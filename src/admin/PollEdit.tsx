import React from 'react';
import { Edit, SelectInput } from 'react-admin';
import { Box, Typography } from '@mui/material';
import EditActions from './EditActions';
import { PollForm } from './PollForm';

export const PollEdit = () => (
  <Box sx={{ py: 4, px: 2, maxW: '800px', mx: 'auto' }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
      <div>
        <Typography variant="h4" sx={{ fontWeight: 850, color: '#0f172a' }}>
          Abstimmung bearbeiten
        </Typography>
        <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
          Passe die Inhalte deiner Abstimmung oder ihren Status an.
        </Typography>
      </div>
    </Box>
    <Edit title="Abstimmung bearbeiten" actions={<EditActions />} mutationMode="pessimistic">
      <PollForm>
        <SelectInput
          id="poll-status-select"
          source="_status"
          label="Status"
          choices={[
            { id: 'active', name: 'Aktiv' },
            { id: 'closed', name: 'Beendet' },
            { id: 'archived', name: 'Archiviert' }
          ]}
          sx={{ minWidth: '220px' }}
        />
      </PollForm>
    </Edit>
  </Box>
);
