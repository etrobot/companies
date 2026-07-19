import express from 'express';
import cors from 'cors';
import * as XLSX from 'xlsx';
import { initializeData, filterData, getAllData, isInitialized, getStocks, getReportUrl, getAllReportUrls } from './data-service';
import { fetchCompanyDetail, fetchCompanyDetailsBatch } from './scraper';
import { FilterParams, HoldingCompany, CompanyDetail } from './types';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// 获取初始化状态
app.get('/api/status', (_req, res) => {
  res.json({ initialized: isInitialized(), total: getAllData().length });
});

// 获取股票列表
app.get('/api/stocks', (_req, res) => {
  res.json({ data: getStocks() });
});

// 获取所有数据（带过滤）
app.get('/api/holdings', (req, res) => {
  if (!isInitialized()) {
    return res.status(503).json({ error: '数据尚未初始化完成' });
  }

  const params: FilterParams = {
    companyType: req.query.companyType as string | undefined,
    keyword: req.query.keyword as string | undefined,
    parentCode: req.query.parentCode as string | undefined,
    holdRateMin: req.query.holdRateMin ? Number(req.query.holdRateMin) : undefined,
    holdRateMax: req.query.holdRateMax ? Number(req.query.holdRateMax) : undefined,
    registerCapitalMin: req.query.registerCapitalMin ? Number(req.query.registerCapitalMin) : undefined,
    registerCapitalMax: req.query.registerCapitalMax ? Number(req.query.registerCapitalMax) : undefined,
    investMoneyMin: req.query.investMoneyMin ? Number(req.query.investMoneyMin) : undefined,
    investMoneyMax: req.query.investMoneyMax ? Number(req.query.investMoneyMax) : undefined,
    companyNetMin: req.query.companyNetMin ? Number(req.query.companyNetMin) : undefined,
    companyNetMax: req.query.companyNetMax ? Number(req.query.companyNetMax) : undefined,
  };

  const data = filterData(params);
  res.json({ data, total: data.length });
});

// 导出 Excel
app.get('/api/export', (req, res) => {
  if (!isInitialized()) {
    return res.status(503).json({ error: '数据尚未初始化完成' });
  }

  const params: FilterParams = {
    companyType: req.query.companyType as string | undefined,
    keyword: req.query.keyword as string | undefined,
    parentCode: req.query.parentCode as string | undefined,
    holdRateMin: req.query.holdRateMin ? Number(req.query.holdRateMin) : undefined,
    holdRateMax: req.query.holdRateMax ? Number(req.query.holdRateMax) : undefined,
    registerCapitalMin: req.query.registerCapitalMin ? Number(req.query.registerCapitalMin) : undefined,
    registerCapitalMax: req.query.registerCapitalMax ? Number(req.query.registerCapitalMax) : undefined,
    investMoneyMin: req.query.investMoneyMin ? Number(req.query.investMoneyMin) : undefined,
    investMoneyMax: req.query.investMoneyMax ? Number(req.query.investMoneyMax) : undefined,
    companyNetMin: req.query.companyNetMin ? Number(req.query.companyNetMin) : undefined,
    companyNetMax: req.query.companyNetMax ? Number(req.query.companyNetMax) : undefined,
  };

  const data = filterData(params);

  // 转换为导出格式
  const exportData = data.map((item) => ({
    '母公司代码': item.parent_code,
    '母公司名称': item.parent_name,
    '公司名称': item.name,
    '公司类型': item.company_type,
    '持股比例(%)': item.hold_rate ? parseFloat(item.hold_rate) : '',
    '投资金额(元)': item.invest_money ? parseFloat(item.invest_money) : '',
    '注册资本(元)': item.register_capital ? parseFloat(item.register_capital) : '',
    '净资产(元)': item.company_net ? parseFloat(item.company_net) : '',
    '主营业务': item.product || '',
    '是否合并': item.is_merge === '1' ? '是' : '否',
    '报告期': item.date,
    '公告日期': item.announcement_date,
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '参股控股公司');

  // 设置列宽
  ws['!cols'] = [
    { wch: 10 }, { wch: 12 }, { wch: 30 }, { wch: 10 },
    { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
    { wch: 40 }, { wch: 8 }, { wch: 12 }, { wch: 12 },
  ];

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=holdings_export.xlsx');
  res.send(buffer);
});

// 获取报告URL
app.get('/api/report-urls', (_req, res) => {
  const urls = getAllReportUrls();
  const result: Record<string, string> = {};
  urls.forEach((v, k) => { result[k] = v; });
  res.json({ data: result });
});

// 获取单个企业详情（简介分块）
app.get('/api/company-detail/:id', async (req, res) => {
  const { id } = req.params;
  const url = `https://kuaicha.10jqka.com.cn/yuqingwebapp/yuqingapp/#/companyDetail?scFrom=f10&id=${id}`;

  try {
    const detail = await fetchCompanyDetail(url);
    if (!detail) {
      return res.status(404).json({ error: `未找到企业 ${id} 的详情` });
    }
    res.json({ data: detail });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 批量抓取当前过滤结果中所有企业的详情
app.post('/api/scrape-details', async (req, res) => {
  if (!isInitialized()) {
    return res.status(503).json({ error: '数据尚未初始化完成' });
  }

  const params: FilterParams = req.body || {};
  const data = filterData(params);

  // 只取有 url 的条目
  const targets = data
    .filter((item) => item.url && item.url.includes('id='))
    .map((item) => ({ id: item.id, name: item.name, url: item.url }));

  if (targets.length === 0) {
    return res.json({ data: {}, message: '没有可抓取的企业URL' });
  }

  console.log(`🔍 开始批量抓取 ${targets.length} 家企业详情...`);
  const details = await fetchCompanyDetailsBatch(targets);

  const result: Record<string, CompanyDetail> = {};
  details.forEach((v, k) => { result[k] = v; });

  res.json({ data: result, total: details.size });
});

// 手动触发重新初始化
app.post('/api/reinitialize', async (_req, res) => {
  try {
    await initializeData();
    res.json({ success: true, total: getAllData().length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 启动服务器
app.listen(PORT, async () => {
  console.log(`🖥️  服务器已启动: http://localhost:${PORT}`);
  console.log('📦 正在初始化数据...');

  // 启动时初始化数据
  try {
    await initializeData();
  } catch (err) {
    console.error('初始化失败:', err);
  }
});

// 优雅退出
process.on('SIGINT', () => {
  process.exit(0);
});
