import { Box, Card, Flex, Grid, Stack, Text } from '@sanity/ui'
import { set, useFormValue } from 'sanity'
import { CUSTOM, resolveTheme, themes } from '../sanity/themes.js'

/** Clickable colour swatches instead of a plain dropdown. */
export default function ThemeInput({ value, onChange, readOnly }) {
  const current = value || 'orange'
  const customAccent = useFormValue(['customAccent'])
  const custom = resolveTheme(CUSTOM, customAccent || '#e4572e')
  const options = [
    ...Object.entries(themes).map(([key, t]) => [key, { ...t, ink: '#141414' }]),
    [CUSTOM, { label: 'Custom colour', accent: custom.accent, ink: custom.ink }],
  ]
  return (
    <Grid columns={[1, 3]} gap={3}>
      {options.map(([key, t]) => {
        const selected = key === current
        return (
          <Card
            key={key}
            as="button"
            type="button"
            disabled={readOnly}
            onClick={() => onChange(set(key))}
            padding={3}
            radius={3}
            border
            tone={selected ? 'primary' : 'default'}
            style={{ cursor: readOnly ? 'default' : 'pointer', textAlign: 'left', outline: selected ? `2px solid ${t.accent}` : 'none' }}
          >
            <Stack space={3}>
              <Box style={{ height: 64, borderRadius: 6, background: '#111', padding: 10, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'Jost, Futura, sans-serif', fontWeight: 300, color: '#eee', fontSize: 15 }}>
                  <span style={{ color: t.accent }}>CS</span> DSGN
                </span>
                <span style={{ alignSelf: 'flex-start', background: t.accent, color: t.ink, fontSize: 11, padding: '3px 10px', borderRadius: 99 }}>
                  Let’s Collaborate
                </span>
              </Box>
              <Flex align="center" gap={2}>
                <span style={{ width: 12, height: 12, borderRadius: 99, background: t.accent, display: 'inline-block' }} />
                <Text size={1} weight={selected ? 'semibold' : 'regular'}>{t.label}{selected ? ' ✓' : ''}</Text>
              </Flex>
            </Stack>
          </Card>
        )
      })}
    </Grid>
  )
}
