import React from 'react';
import { render, screen } from '@testing-library/react';
import App from '../App';

test('renders App and shows API Clients page by default', () => {
  render(<App />);
  // App default view is settings-api-clients
  expect(screen.getByRole('heading', { name: /API Clients/i })).toBeInTheDocument();
});
