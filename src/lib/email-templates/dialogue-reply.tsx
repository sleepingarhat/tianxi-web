import * as React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  title?: string
  snippet?: string
  url?: string
}

const DialogueReplyEmail = ({ title, snippet, url }: Props) => (
  <Html lang="zh-Hant-HK" dir="ltr">
    <Head />
    <Preview>{title || '與開發者對話有新留言'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>天喜預測 · tianxi.racing</Text>
        <Heading style={h1}>{title || '與開發者對話有新留言'}</Heading>
        {snippet ? <Text style={quote}>「{snippet}」</Text> : null}
        <Button style={button} href={url || 'https://tianxi.racing/dialogue'}>打開對話</Button>
        <Text style={small}>你可以喺「我的帳戶 → 提示設定」關閉開發者對話通知。</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: DialogueReplyEmail,
  subject: (d: Record<string, any>) => String(d['title'] || '與開發者對話有新留言'),
  displayName: '與開發者對話回覆',
  previewData: { title: '與開發者對話：天喜團隊 回覆咗', snippet: '多謝你嘅意見，我哋會跟進。', url: 'https://tianxi.racing/dialogue' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, "PingFang HK", sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { color: '#8a6d1f', fontSize: '13px', fontWeight: 700 }
const h1 = { color: '#1a1a1a', fontSize: '20px', margin: '12px 0' }
const quote = { color: '#333333', fontSize: '15px', borderLeft: '3px solid #c9a227', paddingLeft: '12px' }
const button = { backgroundColor: '#1f5c45', color: '#ffffff', padding: '10px 18px', borderRadius: '6px', fontSize: '14px', fontWeight: 700 }
const small = { color: '#777777', fontSize: '12px', marginTop: '20px' }
