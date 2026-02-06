import React from 'react';
import { render, screen } from '@testing-library/react';
import { ApiClientsPage } from '../pages/ApiClients';

test('renders API Clients title and REST API Beta text', () => {
  render(<ApiClientsPage />);
  // target the main heading specifically
  expect(screen.getByRole('heading', { name: /API Clients/i })).toBeInTheDocument();
  expect(screen.getByText(/REST API Beta/i)).toBeInTheDocument();
});
