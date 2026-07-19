import { HoldingCompany, FilterParams, StockInfo } from './types';
import { fetchAllHoldingCompanies } from './api-client';
import { INIT_STOCKS } from './stocks';

// 内存数据存储
let holdingsData: HoldingCompany[] = [];
let reportUrls: Map<string, string> = new Map(); // parentCode -> reportUrl
let initialized = false;

export function isInitialized() {
  return initialized;
}

export function getStocks(): StockInfo[] {
  return INIT_STOCKS;
}

// 初始化：拉取所有股票数据，只保留有 company_net 的条目
export async function initializeData(): Promise<void> {
  console.log('🚀 开始初始化数据...');
  holdingsData = [];
  reportUrls = new Map();

  for (const stock of INIT_STOCKS) {
    try {
      console.log(`  📊 正在获取 ${stock.name}(${stock.code}) 的控股公司数据...`);
      const { data, reportUrl } = await fetchAllHoldingCompanies(stock.code, stock.market);

      if (reportUrl) {
        reportUrls.set(stock.code, reportUrl);
      }

      // 只保留有 company_net 的条目
      const filtered = data
        .filter((item) => item.company_net !== null && item.company_net !== '')
        .map((item) => ({
          ...item,
          parent_code: stock.code,
          parent_name: stock.name,
        }));

      holdingsData.push(...filtered);
      console.log(`  ✅ ${stock.name}: 共${data.length}条，有效(有净资产)${filtered.length}条`);

      // 请求间隔，避免被封
      await new Promise((r) => setTimeout(r, 800));
    } catch (err) {
      console.error(`  ❌ ${stock.name}(${stock.code}) 获取失败:`, err);
    }
  }

  initialized = true;
  console.log(`🎉 初始化完成！共 ${holdingsData.length} 条有效数据`);
}

// 多条件过滤
export function filterData(params: FilterParams): HoldingCompany[] {
  let result = [...holdingsData];

  if (params.parentCode) {
    result = result.filter((item) => item.parent_code === params.parentCode);
  }

  if (params.companyType) {
    result = result.filter((item) => item.company_type === params.companyType);
  }

  if (params.keyword) {
    const kw = params.keyword.toLowerCase();
    result = result.filter(
      (item) =>
        item.name.toLowerCase().includes(kw) ||
        (item.product && item.product.toLowerCase().includes(kw))
    );
  }

  if (params.holdRateMin !== undefined) {
    result = result.filter((item) => {
      const rate = parseFloat(item.hold_rate || '0');
      return rate >= params.holdRateMin!;
    });
  }

  if (params.holdRateMax !== undefined) {
    result = result.filter((item) => {
      const rate = parseFloat(item.hold_rate || '0');
      return rate <= params.holdRateMax!;
    });
  }

  if (params.registerCapitalMin !== undefined) {
    result = result.filter((item) => {
      const val = parseFloat(item.register_capital || '0');
      return val >= params.registerCapitalMin!;
    });
  }

  if (params.registerCapitalMax !== undefined) {
    result = result.filter((item) => {
      const val = parseFloat(item.register_capital || '0');
      return val <= params.registerCapitalMax!;
    });
  }

  if (params.investMoneyMin !== undefined) {
    result = result.filter((item) => {
      const val = parseFloat(item.invest_money || '0');
      return val >= params.investMoneyMin!;
    });
  }

  if (params.investMoneyMax !== undefined) {
    result = result.filter((item) => {
      const val = parseFloat(item.invest_money || '0');
      return val <= params.investMoneyMax!;
    });
  }

  if (params.companyNetMin !== undefined) {
    result = result.filter((item) => {
      const val = parseFloat(item.company_net || '0');
      return val >= params.companyNetMin!;
    });
  }

  if (params.companyNetMax !== undefined) {
    result = result.filter((item) => {
      const val = parseFloat(item.company_net || '0');
      return val <= params.companyNetMax!;
    });
  }

  return result;
}

export function getAllData(): HoldingCompany[] {
  return holdingsData;
}

export function getReportUrl(code: string): string | undefined {
  return reportUrls.get(code);
}

export function getAllReportUrls(): Map<string, string> {
  return reportUrls;
}
