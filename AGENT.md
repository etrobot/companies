# 上市企业参股控股公司详情表系统

## 项目概述

从同花顺(10jqka)抓取上市企业的参股/控股公司数据，支持多条件过滤、Excel 导出，并通过快查(kuaicha) API 获取企业简介分块详情。

## 技术栈

- **后端**: TypeScript + Express + tsx（端口 3001）
- **前端**: React 18 + Vite + Ant Design 5（端口 5173，代理 /api → 3001）
- **包管理**: pnpm
- **数据源**: 同花顺 basicapi + 快查 kuaicha API（纯 HTTP，无需浏览器）

## 项目结构

```
companies/
├── package.json              # 根配置，concurrently 并行启动
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts          # Express 入口，所有 API 路由
│       ├── types.ts          # 核心类型定义
│       ├── stocks.ts         # 预置的 15 只上市企业种子列表
│       ├── api-client.ts     # 同花顺控股数据 API 客户端
│       ├── data-service.ts   # 内存数据服务：初始化 + 多条件过滤
│       └── scraper.ts        # 快查 API 企业详情抓取（简介分块）
└── client/
    ├── package.json
    ├── vite.config.ts        # Vite 配置，/api 代理到 3001
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx           # 主应用：状态轮询 + 数据获取
        ├── types.ts          # 前端类型（与 server 对应）
        └── components/
            ├── StatusBar.tsx     # 初始化状态提示
            ├── FilterPanel.tsx   # 多条件过滤面板
            └── HoldingsTable.tsx # 数据表格（排序、分页）
```

## 数据源与 API

### 1. 控股公司数据（同花顺 basicapi）

```
GET https://basic.10jqka.com.cn/basicapi/holder/stock/holding/company
  ?code={股票代码}&market={市场}&page=1&size=100&sortField=investMoney&sortOrder=-1
```

- market: `17`=沪市, `33`=深市
- 需要 `hexin-v` 请求头（见 api-client.ts）
- 返回字段: id, name, company_type, hold_rate, invest_money, register_capital, company_net, product, url 等
- **初始化时只保留 `company_net` 非空的条目**

### 2. 企业详情（快查 kuaicha API）

从控股公司的 `url` 字段提取 `org_id`（如 `T000167709`），调用：

```
GET https://kuaicha.10jqka.com.cn/open/app/v1/enterprise_info/basic_sdk?org_id={id}&V=V3
```

返回企业简介分块 `enterprise_introduction_list`：
- 简介、企业经营（营收/净利润/总资产/主营业务）、所属产业链、投资布局、合作伙伴、科技创新、风险信息、舆情信息等

```
GET https://kuaicha.10jqka.com.cn/enterprise_info_app/V1/enterprise/invoice?org_id={id}
```

返回工商信息：注册地址、电话、开户银行、税号等。

> 注意：简介内容中的 `<![JSON[...]]>` 标记需清理（scraper.ts 中 cleanContent 处理）。

## 后端 API 路由

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/status` | 初始化状态 + 数据总量 |
| GET | `/api/stocks` | 预置股票列表 |
| GET | `/api/holdings` | 控股数据（支持 FilterParams 查询参数） |
| GET | `/api/export` | 导出 Excel（同 holdings 过滤参数） |
| GET | `/api/report-urls` | 各股票的年报 PDF URL |
| GET | `/api/company-detail/:id` | 单个企业详情（简介分块） |
| POST | `/api/scrape-details` | 批量抓取企业详情（body 为 FilterParams） |
| POST | `/api/reinitialize` | 重新拉取初始化数据 |

### FilterParams 过滤参数

```typescript
{
  parentCode?: string;        // 母公司股票代码
  companyType?: string;       // 子公司 | 联营企业 | 合营企业
  keyword?: string;           // 公司名称/主营业务关键词
  holdRateMin/Max?: number;   // 持股比例范围(%)
  registerCapitalMin/Max?: number; // 注册资本范围(元)
  investMoneyMin/Max?: number;     // 投资金额范围(元)
  companyNetMin/Max?: number;      // 净资产范围(元)
}
```

## 核心数据模型

```typescript
interface HoldingCompany {
  id: string;              // 快查企业ID
  name: string;            // 公司名称
  company_type: string;    // 子公司/联营企业/合营企业
  hold_rate: string|null;  // 持股比例
  invest_money: string;    // 投资金额
  register_capital: string|null; // 注册资本
  company_net: string|null;      // 净资产（初始化过滤依据）
  product: string|null;    // 主营业务
  url: string;             // 快查详情页URL（含 org_id）
  parent_code: string;     // 母公司股票代码
  parent_name: string;     // 母公司名称
}

interface CompanyDetail {
  orgId: string;
  name: string;
  email?: string;
  introBlocks: { title: string; content: string }[];  // 简介分块
  invoice?: { address, phone, bankName, bankAccount, taxRegNum };
}
```

## 启动方式

```bash
# 安装依赖
cd server && pnpm install
cd ../client && pnpm install

# 启动后端（自动初始化数据，约 15 秒）
cd server && pnpm dev

# 启动前端
cd client && pnpm dev
```

访问 http://localhost:5173

## 关键设计决策

1. **内存存储**: 数据量小（~71条），启动时一次性拉取存入内存，无需数据库
2. **只保留有 company_net 的条目**: 过滤掉无净资产数据的空壳公司
3. **企业详情用 HTTP API 而非 Playwright**: kuaicha 的 JSON API 可直接调用，无需渲染页面
4. **请求间隔 600-800ms**: 避免触发反爬

## 扩展方向

- 增加更多上市企业：编辑 `server/src/stocks.ts` 的 `INIT_STOCKS` 数组
- 持久化存储：将内存数据改为 SQLite/JSON 文件
- 前端企业详情弹窗：调用 `/api/company-detail/:id` 展示简介分块
- 定时刷新：用 cron 定期重新初始化数据
