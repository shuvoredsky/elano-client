import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CmsBlockRenderer } from './components/cms-block-renderer';

describe('CmsBlockRenderer', () => {
  it('sanitizes XSS script tags and event handlers inside richText blocks', () => {
    const { container } = render(
      <CmsBlockRenderer
        blocks={[
          {
            type: 'richText',
            html: '<p>Safe content</p><script>alert("xss")</script><img src="x" onerror="alert(2)" />',
          },
        ]}
      />
    );

    expect(screen.getByText('Safe content')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
    expect(container.innerHTML).not.toContain('alert(');
  });

  it('renders headings, lists, FAQ, CTA (neutralizing javascript: URLs) and safely skips unknown blocks', () => {
    render(
      <CmsBlockRenderer
        blocks={[
          { type: 'heading', level: 2, text: 'Shipping Policy' },
          { type: 'list', ordered: false, items: ['Dhaka: 24-48 hours', 'Outside Dhaka: 3-5 days'] },
          {
            type: 'faq',
            items: [{ question: 'Do you offer COD?', answer: 'Yes, Cash on Delivery is available.' }],
          },
          {
            type: 'cta',
            title: 'Need Help?',
            buttonText: 'Shop Now',
            buttonUrl: 'javascript:alert(1)',
          },
          { type: 'future-unknown-widget', foo: 'bar' },
        ]}
      />
    );

    expect(screen.getByRole('heading', { name: 'Shipping Policy' })).toBeInTheDocument();
    expect(screen.getByText('Dhaka: 24-48 hours')).toBeInTheDocument();
    expect(screen.getByText('Do you offer COD?')).toBeInTheDocument();
    const ctaLink = screen.getByRole('link', { name: 'Shop Now' });
    expect(ctaLink).toHaveAttribute('href', '/products');
  });
});
