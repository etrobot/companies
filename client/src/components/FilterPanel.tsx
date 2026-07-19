import { useState } from 'react'
import { Card, Form, Select, Input, InputNumber, Button, Space, Row, Col } from 'antd'
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@ant-design/icons'
import { FilterParams, StockInfo } from '../types'

interface Props {
  stocks: StockInfo[]
  onFilter: (params: FilterParams) => void
  onReset: () => void
  onExport: () => void
}

const COMPANY_TYPES = [
  { label: '子公司', value: '子公司' },
  { label: '联营企业', value: '联营企业' },
  { label: '合营企业', value: '合营企业' },
]

export default function FilterPanel({ stocks, onFilter, onReset, onExport }: Props) {
  const [form] = Form.useForm()

  const handleSearch = () => {
    const values = form.getFieldsValue()
    const params: FilterParams = {}

    if (values.parentCode) params.parentCode = values.parentCode
    if (values.companyType) params.companyType = values.companyType
    if (values.keyword) params.keyword = values.keyword
    if (values.holdRateMin !== undefined && values.holdRateMin !== null) params.holdRateMin = values.holdRateMin
    if (values.holdRateMax !== undefined && values.holdRateMax !== null) params.holdRateMax = values.holdRateMax
    if (values.registerCapitalMin !== undefined && values.registerCapitalMin !== null) params.registerCapitalMin = values.registerCapitalMin
    if (values.registerCapitalMax !== undefined && values.registerCapitalMax !== null) params.registerCapitalMax = values.registerCapitalMax
    if (values.investMoneyMin !== undefined && values.investMoneyMin !== null) params.investMoneyMin = values.investMoneyMin
    if (values.investMoneyMax !== undefined && values.investMoneyMax !== null) params.investMoneyMax = values.investMoneyMax
    if (values.companyNetMin !== undefined && values.companyNetMin !== null) params.companyNetMin = values.companyNetMin
    if (values.companyNetMax !== undefined && values.companyNetMax !== null) params.companyNetMax = values.companyNetMax

    onFilter(params)
  }

  const handleReset = () => {
    form.resetFields()
    onReset()
  }

  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Form form={form} layout="vertical" size="small">
        <Row gutter={16}>
          <Col span={4}>
            <Form.Item label="母公司" name="parentCode">
              <Select
                allowClear
                placeholder="全部"
                showSearch
                optionFilterProp="label"
                options={stocks.map((s) => ({ label: `${s.name}(${s.code})`, value: s.code }))}
              />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item label="公司类型" name="companyType">
              <Select allowClear placeholder="全部" options={COMPANY_TYPES} />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item label="关键词" name="keyword">
              <Input placeholder="公司名称/主营业务" allowClear />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item label="持股比例(%)">
              <Space>
                <Form.Item name="holdRateMin" noStyle>
                  <InputNumber placeholder="最小" style={{ width: 90 }} min={0} max={100} />
                </Form.Item>
                <span>~</span>
                <Form.Item name="holdRateMax" noStyle>
                  <InputNumber placeholder="最大" style={{ width: 90 }} min={0} max={100} />
                </Form.Item>
              </Space>
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item label="注册资本(元)">
              <Space>
                <Form.Item name="registerCapitalMin" noStyle>
                  <InputNumber placeholder="最小" style={{ width: 110 }} min={0} />
                </Form.Item>
                <span>~</span>
                <Form.Item name="registerCapitalMax" noStyle>
                  <InputNumber placeholder="最大" style={{ width: 110 }} min={0} />
                </Form.Item>
              </Space>
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={6}>
            <Form.Item label="投资金额(元)">
              <Space>
                <Form.Item name="investMoneyMin" noStyle>
                  <InputNumber placeholder="最小" style={{ width: 110 }} min={0} />
                </Form.Item>
                <span>~</span>
                <Form.Item name="investMoneyMax" noStyle>
                  <InputNumber placeholder="最大" style={{ width: 110 }} min={0} />
                </Form.Item>
              </Space>
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item label="净资产(元)">
              <Space>
                <Form.Item name="companyNetMin" noStyle>
                  <InputNumber placeholder="最小" style={{ width: 110 }} />
                </Form.Item>
                <span>~</span>
                <Form.Item name="companyNetMax" noStyle>
                  <InputNumber placeholder="最大" style={{ width: 110 }} />
                </Form.Item>
              </Space>
            </Form.Item>
          </Col>
          <Col span={12} style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 24 }}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                查询
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                重置
              </Button>
              <Button icon={<DownloadOutlined />} onClick={onExport}>
                导出 Excel
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </Card>
  )
}
