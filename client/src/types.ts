export interface HoldingCompany {
  id: string
  name: string
  date: string
  declare_date: string
  company_type: string
  hold_rate: string | null
  product: string | null
  is_merge: string | null
  invest_money: string
  register_capital: string | null
  company_net: string | null
  url: string
  announcement_date: string
  parent_code: string
  parent_name: string
}

export interface StockInfo {
  code: string
  name: string
  market: string
}

export interface FilterParams {
  companyType?: string
  holdRateMin?: number
  holdRateMax?: number
  registerCapitalMin?: number
  registerCapitalMax?: number
  investMoneyMin?: number
  investMoneyMax?: number
  companyNetMin?: number
  companyNetMax?: number
  keyword?: string
  parentCode?: string
}
