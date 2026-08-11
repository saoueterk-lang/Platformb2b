'use client';

import React from 'react';
import { AppProvider } from '../../lib/context/AppContext';
import { PortalMain } from '../../components/portal/PortalMain';

export default function OmraPage() {
  return (
    <AppProvider>
      <PortalMain />
    </AppProvider>
  );
}
