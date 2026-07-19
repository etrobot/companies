import { useState, useEffect, useCallback } from 'react'
import { ConfigProvider, Layout, Typography, message } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import FilterPanel from './components/FilterPanel'
import HoldingsTable from './components/HoldingsTable'
import StatusBar from './components/StatusBar'
import { FilterParams, HoldingCompany, StockInfo } from './types'
import axios from 'axios'

const { Header, Content } = Layout
const { Title } = Typography

export default function App() {
  const [data, setData] = useState<HoldingCompany[]>([])
  const [stocks, setStocks] = useState<StockInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [total, setTotal] = useState(0)
  const [filters, setFilters] = useState<FilterParams>({})

  const fetchStatus = useCallback(async () => {
    try {
      const res = await axios.get('/api/status')
      setInitialized(res.data.initialized)
    } catch {
      // server not ready
    }
  }, [])

  const fetchStocks = useCallback(async () => {
    try {
      const res = await axios.get('/api/stocks')
      setStocks(res.data.data)
    } catch {
      // ignore
    }
  }, [])

  const fetchData = useCallback(async (params: FilterParams = {}) => {
    setLoading(true)
    try {
      const res = await axios.get('/api/holdings', { params })
      setData(res.data.data)
      setTotal(res.data.total)
    } catch (err: any) {
      if (err.response?.status === 503) {
        message.warning('数据正在初始化中，请稍候...')
      } else {
        message.error('获取数据失败')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchStatus()
    fetchStocks()
    const timer = setInterval(async () => {
      const res = await axios.get('/api/status')
      setInitialized(res.data.initialized)
      if (res.data.initialized) {
        clearInterval(timer)
        fetchData()
      }
    }, 3000)
    return () => clearInterval(timer)
  }, [fetchStatus, fetchStocks, fetchData])

  const handleFilter = (params: FilterParams) => {
    setFilters(params)
    fetchData(params)
  }

  const handleReset = () => {
    setFilters({})
    fetchData({})
  }

  const handleExport = () => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== '') {
        params.append(key, String(val))
      }
    })
    window.open(`/api/export?${params.toString()}`, '_blank')
  }

  return (
    <ConfigProvider locale={zhCN}>
      <Layout style={{ minHeight: '100vh' }}>
        <Header style={{ background: '#001529', display: 'flex', alignItems: 'center' }}>
          <Title level={3} style={{ color: '#fff', margin: 0 }}>
            上市企业参股控股公司详情表
          </Title>
        </Header>
        <Content style={{ padding: '24px', background: '#f5f5f5' }}>
          <StatusBar initialized={initialized} total={total} />
          <FilterPanel
            stocks={stocks}
            onFilter={handleFilter}
            onReset={handleReset}
            onExport={handleExport}
          />
          <HoldingsTable data={data} loading={loading} stocks={stocks} />
        </Content>
      </Layout>
    </ConfigProvider>
  )
}
