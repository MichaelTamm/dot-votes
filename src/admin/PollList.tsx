import React from 'react';
import { 
  List, 
  Datagrid, 
  TextField, 
  NumberField, 
  FunctionField, 
  EditButton, 
  DeleteButton, 
  useResourceDefinition,
} from 'react-admin';
import { Box, Typography } from '@mui/material';
import ListActions from './ListActions';
import EmptyState from './EmptyState';
import PresentButton from './PresentButton';
import StatusBadge from './StatusBadge';

export default function PollList() {
  const { hasCreate } = useResourceDefinition();

  return (
    <Box sx={{ py: 4, px: 2 }}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Typography variant="h4" sx={{ fontWeight: 850, color: '#0f172a', tracking: '-0.03em' }}>
            Deine Abstimmungen
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
            Hier kannst du deine Abstimmungen verwalten und präsentieren.
          </Typography>
        </div>
      </Box>

      <List 
        actions={hasCreate ? <ListActions /> : false}
        empty={hasCreate ? <EmptyState /> : <Typography>Keine archivierten Abstimmungen vorhanden.</Typography>}
        error={<Typography sx={{ p: 2 }}>Die Abstimmungen konnten nicht geladen werden. Bitte versuche es später erneut.</Typography>}
        sort={{ field: '_metadata.createdAt', order: 'DESC' }}
        sx={{
          '& .RaList-main': { 
            boxShadow: 'none',
            backgroundColor: 'transparent'
          } 
        }}
      >
        <Datagrid 
          bulkActionButtons={false}
          sx={{
            background: '#ffffff',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid #e2e8f0',
            '& .MuiTableCell-head': {
              fontWeight: 'bold',
              color: '#475569',
              background: '#f8f9fa',
              borderBottom: '2px solid #e2e8f0',
              py: 2
            },
            '& .MuiTableRow-root:hover': {
              backgroundColor: '#f8fafc'
            },
            '& .MuiTableCell-body': {
              py: 2.5
            }
          }}
        >
          <FunctionField
            id="code-col"
            label="Code"
            render={(record: any) => (
              <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100">
                {record.id}
              </span>
            )}
          />
          <TextField source="title" label="Titel" sx={{ fontWeight: 'bold' }} />
          <NumberField source="dotsPerVoter" label="Dots pro Teilnehmer" />
          <StatusBadge label="Status" />
          
          <PresentButton label="Präsentation" />
          <EditButton 
            id="edit-btn"
            label="Bearbeiten" 
            sx={{ color: '#475569', fontWeight: 'bold' }} 
          />
          {hasCreate && (
            <DeleteButton 
              id="delete-btn"
              label="Archivieren" 
              mutationMode="pessimistic"
              sx={{ color: '#ef4444', fontWeight: 'bold' }} 
            />
          )}
        </Datagrid>
      </List>
    </Box>
  );
}
