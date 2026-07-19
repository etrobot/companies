import { Card, Tag, Space, Typography } from 'antd'
import { CheckCircleOutlined, LoadingOutlined } from '@ant-design/icons'

const { Text } = Typography

interface Props {
  initialized: boolean
  total: number
}

export default function StatusBar({ initialized, total }: Props) {
  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Space>
        {initialized ? (
          <Tag icon={<CheckCircleOutlined />} color="success">
            数据已就绪
          </Tag>
        ) : (
          <Tag icon={<LoadingOutlined />} color="processing">
            数据初始化中...
          </Tag>
        )}
        <Text type="secondary">
          当前共 <Text strong>{total}</Text> 条有效记录（仅含有净资产数据）
        </Text>
      </Space>
    </Card>
  )
}
