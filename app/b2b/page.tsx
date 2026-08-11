'use client';

import React, { useEffect } from 'react';
import { AppProvider, useApp } from '../../lib/context/AppContext';
import { PortalMain } from '../../components/portal/PortalMain';

function B2BWrapper() {
  const { setPortalMode } = useApp();

  useEffect(() => {
    setPortalMode('B2B');
  }, [setPortalMode]);

  return <PortalMain />;
}

export default function B2BPage() {
  return (
    <AppProvider>
      <B2BWrapper />
    </AppProvider>
  );
}
