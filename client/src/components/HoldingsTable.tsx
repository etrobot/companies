import { Table, Tag, Tooltip, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { HoldingCompany, StockInfo } from '../types'

const { Text, Link } = Typography

interface Props {
  data: HoldingCompany[]
  loading: boolean
  stocks: StockInfo[]
}

// 格式化金额显示（万元）
function formatMoney(val: string | null): string {
  if (!val) return '-'
  const num = parseFloat(val)
  if (Math.abs(num) >= 100000000) {
    return `${(num / 100000000).toFixed(2)}亿`
  }
  if (Math.abs(num) >= 10000) {
    return `${(num / 10000).toFixed(2)}万`
  }
  return num.toFixed(2)
}

export default function HoldingsTable({ data, loading }: Props) {
  const columns: ColumnsType<HoldingCompany> = [
    {
      title: '母公司',
      dataIndex: 'parent_name',
      key: 'parent_name',
      width: 100,
      fixed: 'left',
      render: (name: string, record) => (
        <Text strong>{name}({record.parent_code})</Text>
      ),
    },
    {
      title: '公司名称',
      dataIndex: 'name',
      key: 'name',
      width: 220,
      fixed: 'left',
      render: (name: string, record) => (
        record.url ? (
          <Link href={record.url} target="_blank" rel="noopener">{name}</Link>
        ) : (
          <Text>{name}</Text>
        )
      ),
    },
    {
      title: '公司类型',
      dataIndex: 'company_type',
      key: 'company_type',
      width: 90,
      render: (type: string) => {
        const color = type === '子公司' ? 'blue' : type === '联营企业' ? 'orange' : 'green'
        return <Tag color={color}>{type}</Tag>
      },
      filters: [
        { text: '子公司', value: '子公司' },
        { text: '联营企业', value: '联营企业' },
        { text: '合营企业', value: '合营企业' },
      ],
      onFilter: (value, record) => record.company_type === value,
    },
    {
      title: '持股比例(%)',
      dataIndex: 'hold_rate',
      key: 'hold_rate',
      width: 110,
      sorter: (a, b) => parseFloat(a.hold_rate || '0') - parseFloat(b.hold_rate || '0'),
      render: (val: string | null) => val ? `${parseFloat(val).toFixed(2)}%` : '-',
    },
    {
      title: '投资金额',
      dataIndex: 'invest_money',
      key: 'invest_money',
      width: 120,
      sorter: (a, b) => parseFloat(a.invest_money || '0') - parseFloat(b.invest_money || '0'),
      render: (val: string) => formatMoney(val),
    },
    {
      title: '注册资本',
      dataIndex: 'register_capital',
      key: 'register_capital',
      width: 120,
      sorter: (a, b) => parseFloat(a.register_capital || '0') - parseFloat(b.register_capital || '0'),
      render: (val: string | null) => formatMoney(val),
    },
    {
      title: '净资产',
      dataIndex: 'company_net',
      key: 'company_net',
      width: 120,
      sorter: (a, b) => parseFloat(a.company_net || '0') - parseFloat(b.company_net || '0'),
      render: (val: string | null) => {
        if (!val) return '-'
        const num = parseFloat(val)
        return (
          <Text type={num < 0 ? 'danger' : undefined}>
            {formatMoney(val)}
          </Text>
        )
      },
    },
    {
      title: '主营业务',
      dataIndex: 'product',
      key: 'product',
      width: 200,
      ellipsis: {
        showTitle: false,
      },
      render: (val: string | null) => (
        val ? (
          <Tooltip placement="topLeft" title={val}>
            {val}
          </Tooltip>
        ) : '-'
      ),
    },
    {
      title: '是否合并',
      dataIndex: 'is_merge',
      key: 'is_merge',
      width: 80,
      render: (val: string | null) => val === '1' ? <Tag color="green">是</Tag> : <Tag>否</Tag>,
    },
    {
      title: '报告期',
      dataIndex: 'date',
      key: 'date',
      width: 100,
    },
    {
      title: '公告日期',
      dataIndex: 'announcement_date',
      key: 'announcement_date',
      width: 100,
    },
  ]

  return (
    <Table
      columns={columns}
      dataSource={data}
      rowKey={(record) => `${record.parent_code}_${record.id}`}
      loading={loading}
      size="small"
      scroll={{ x: 1400 }}
      pagination={{
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: (total) => `共 ${total} 条`,
        defaultPageSize: 20,
        pageSizeOptions: ['10', '20', '50', '100'],
      }}
    />
  )
}
