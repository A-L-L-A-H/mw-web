import { Badge, Button, Card } from '@moonwitness/ui';

export function DesignSystemShowcase() {
  return (
    <div
      style={{
        padding: '2rem',
        background: 'var(--mw-paper, #FDF8F0)',
        color: 'var(--mw-ink, #1A1A1A)',
        fontFamily: 'serif',
      }}
    >
      <h1>A-L-L-A-H.COM Design System Showcase</h1>
      <p>Tokens, Primitives, Patterns, Themes, RTL, Accessibility, Responsive</p>
      <Card>
        <h2>Primitives</h2>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <Badge>Token</Badge>
          <Badge>Pattern</Badge>
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
        </div>
      </Card>
    </div>
  );
}
