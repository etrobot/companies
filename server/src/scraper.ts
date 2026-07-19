import { CompanyDetail } from './types';

const KUICHA_BASE = 'https://kuaicha.10jqka.com.cn';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Referer': 'https://kuaicha.10jqka.com.cn/yuqingwebapp/yuqingapp/',
};

// 从 url 中提取 org_id，如 T000167709
function extractOrgId(url: string): string | null {
  const match = url.match(/id=([A-Z0-9]+)/);
  return match ? match[1] : null;
}

// 清理 introduction_content 中的 JSON 标记
function cleanContent(content: string): string {
  // 移除 <![JSON[...]]> 标记
  return content.replace(/<!\[JSON\[.*?\]\]>/g, '').trim();
}

// 获取企业基本信息（简介分块）
export async function fetchCompanyDetail(companyUrl: string): Promise<CompanyDetail | null> {
  const orgId = extractOrgId(companyUrl);
  if (!orgId) return null;

  try {
    // 调用 basic_sdk 接口获取简介
    const basicRes = await fetch(
      `${KUICHA_BASE}/open/app/v1/enterprise_info/basic_sdk?org_id=${orgId}&V=V3`,
      { headers: HEADERS }
    );
    const basicJson = await basicRes.json() as any;

    if (basicJson.status_code !== 0 || !basicJson.data?.length) {
      return null;
    }

    const moduleData = basicJson.data[0]?.module_data;
    if (!moduleData) return null;

    // 提取简介分块
    const introBlocks: { title: string; content: string }[] = [];
    if (moduleData.enterprise_introduction_list) {
      for (const block of moduleData.enterprise_introduction_list) {
        introBlocks.push({
          title: block.introduction_title,
          content: cleanContent(block.introduction_content),
        });
      }
    } else if (moduleData.enterprise_introduction) {
      introBlocks.push({
        title: '简介',
        content: cleanContent(moduleData.enterprise_introduction),
      });
    }

    // 调用 invoice 接口获取工商信息
    let invoiceData: CompanyDetail['invoice'] = undefined;
    try {
      const invoiceRes = await fetch(
        `${KUICHA_BASE}/enterprise_info_app/V1/enterprise/invoice?org_id=${orgId}`,
        { headers: HEADERS }
      );
      const invoiceJson = await invoiceRes.json() as any;
      if (invoiceJson.status_code === 0 && invoiceJson.data) {
        invoiceData = {
          address: invoiceJson.data.corp_address,
          phone: invoiceJson.data.reg_phone,
          bankName: invoiceJson.data.bank_name,
          bankAccount: invoiceJson.data.bank_account,
          taxRegNum: invoiceJson.data.tax_reg_num,
        };
      }
    } catch { /* ignore invoice error */ }

    return {
      orgId,
      name: moduleData.enterprise_name,
      email: moduleData.email,
      introBlocks,
      invoice: invoiceData,
    };
  } catch (err) {
    console.error(`  ❌ 获取企业详情失败 [${orgId}]:`, err);
    return null;
  }
}

// 批量获取企业详情
export async function fetchCompanyDetailsBatch(
  urls: { id: string; name: string; url: string }[]
): Promise<Map<string, CompanyDetail>> {
  const results = new Map<string, CompanyDetail>();

  for (const item of urls) {
    if (!item.url) continue;
    console.log(`  🔍 抓取: ${item.name} (${item.id})`);
    const detail = await fetchCompanyDetail(item.url);
    if (detail) {
      results.set(item.id, detail);
      console.log(`  ✅ ${item.name}: ${detail.introBlocks.length} 个简介分块`);
    }
    // 请求间隔
    await new Promise((r) => setTimeout(r, 600));
  }

  return results;
}
