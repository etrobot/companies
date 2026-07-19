export interface HoldingCompany {
  id: string;
  name: string;
  date: string;
  declare_date: string;
  company_type: string;
  hold_rate: string | null;
  product: string | null;
  is_merge: string | null;
  invest_money: string;
  register_capital: string | null;
  company_net: string | null;
  url: string;
  announcement_date: string;
  // 母公司信息
  parent_code: string;
  parent_name: string;
}

export interface StockInfo {
  code: string;
  name: string;
  market: string;
}

export interface ApiResponse {
  status_code: number;
  data: {
    page: number;
    size: number;
    data: HoldingCompany[];
    total: number;
    merge_count: number;
    announcement_date: string;
    report_url: string;
  };
  status_msg: string;
}

export interface FilterParams {
  companyType?: string;
  holdRateMin?: number;
  holdRateMax?: number;
  registerCapitalMin?: number;
  registerCapitalMax?: number;
  investMoneyMin?: number;
  investMoneyMax?: number;
  companyNetMin?: number;
  companyNetMax?: number;
  keyword?: string;
  parentCode?: string;
}

export interface ReportData {
  companyName: string;
  totalAssets?: string;
  totalRevenue?: string;
  netProfit?: string;
  netAssets?: string;
  [key: string]: string | undefined;
}

// 企业详情（从 kuaicha API 抓取）
export interface CompanyDetail {
  orgId: string;
  name: string;
  email?: string;
  introBlocks: { title: string; content: string }[];
  invoice?: {
    address?: string;
    phone?: string;
    bankName?: string;
    bankAccount?: string;
    taxRegNum?: string;
  };
}
