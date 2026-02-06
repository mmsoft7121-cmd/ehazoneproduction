import React from 'react';
import { render, screen } from '@testing-library/react';
import { AuthenticationPage } from '../pages/Authentication';

test('renders Authentication Providers heading and Add Provider button', () => {
  render(<AuthenticationPage />);
  // match the main H1 heading exactly to avoid matching H2s like "All Authentication Providers"
  expect(screen.getByRole('heading', { name: /^Authentication Providers$/i })).toBeInTheDocument();
  expect(screen.getByText(/Add Provider/i)).toBeInTheDocument();
});
