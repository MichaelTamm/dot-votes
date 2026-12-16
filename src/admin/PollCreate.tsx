import React from 'react';
import { Create } from 'react-admin';
import { Box, Typography } from '@mui/material';
import { PollForm } from './PollForm';

export const PollCreate = () => (
  <Box sx={{ py: 4, px: 2, maxW: '800px', mx: 'auto' }}>
    <Typography variant="h4" sx={{ fontWeight: 850, mb: 0.5, color: '#0f172a' }}>
      Neue Abstimmung erstellen
    </Typography>
    <Typography variant="body2" sx={{ color: '#64748b', mb: 4 }}>
      Trage den Titel und die Optionen ein. Ein eindeutiger Abstimmungs-Code wird beim Erstellen automatisch vergeben.
    </Typography>
    <Create title="Neue Abstimmung" redirect="list">
      <PollForm defaultDotsValue={5} />
    </Create>
  </Box>
);
