import { ApiResponse, HoldingCompany } from './types';

const BASE_URL = 'https://basic.10jqka.com.cn/basicapi/holder/stock/holding/company';

const HEADERS = {
  'sec-ch-ua-platform': '"macOS"',
  'Referer': 'https://basic.10jqka.com.cn/astockpc/astockmain/index.html',
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'sec-ch-ua': '"Not;A=Brand";v="8", "Chromium";v="150", "Google Chrome";v="150"',
  'hexin-v': 'BJRj90xqcJmfalKqbrPo2qAHiAV5BLwAzwEuAF0BxgFdDo4AgfwEA_QAdQPa',
  'sec-ch-ua-mobile': '?0',
};

export async function fetchHoldingCompanies(
  code: string,
  market: string,
  page = 1,
  size = 100
): Promise<{ data: HoldingCompany[]; total: number; reportUrl: string }> {
  const url = `${BASE_URL}?code=${code}&market=${market}&page=${page}&size=${size}&sortField=investMoney&sortOrder=-1`;

  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`HTTP error: ${res.status}`);
  }

  const json = (await res.json()) as ApiResponse;
  if (json.status_code !== 0) {
    throw new Error(`API error: ${json.status_msg}`);
  }

  return {
    data: json.data.data,
    total: json.data.total,
    reportUrl: json.data.report_url,
  };
}

// 获取所有分页数据
export async function fetchAllHoldingCompanies(
  code: string,
  market: string
): Promise<{ data: HoldingCompany[]; reportUrl: string }> {
  const firstPage = await fetchHoldingCompanies(code, market, 1, 100);
  let allData = firstPage.data;
  const total = firstPage.total;

  if (total > 100) {
    const totalPages = Math.ceil(total / 100);
    for (let p = 2; p <= totalPages; p++) {
      const pageData = await fetchHoldingCompanies(code, market, p, 100);
      allData = allData.concat(pageData.data);
      // 避免请求过快
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  return { data: allData, reportUrl: firstPage.reportUrl };
}
