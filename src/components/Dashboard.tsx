import React from 'react';
import { 
  List, 
  Datagrid, 
  TextField, 
  NumberField, 
  FunctionField, 
  TopToolbar, 
  CreateButton, 
  EditButton, 
  DeleteButton, 
  useRecordContext,
  useTranslate
} from 'react-admin';
import { Button, Box, Typography, Chip } from '@mui/material';
import { Presentation, Plus, AlertCircle, PlayCircle, Archive, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Custom Action Button to present the poll
const PresentButton = (props: { label?: string }) => {
  const record = useRecordContext();
  const navigate = useNavigate();
  if (!record) return null;

  return (
    <Button
      id={`present-btn-${record.id}`}
      variant="contained"
      color="primary"
      size="small"
      startIcon={<Presentation size={16} />}
      onClick={(e) => {
        e.stopPropagation();
        navigate(`/present/${record.id}`);
      }}
      sx={{ 
        borderRadius: '8px',
        px: 2,
        fontWeight: 'bold',
        textTransform: 'none',
        boxShadow: '0 4px 6px -1px rgba(79, 70, 229, 0.1)'
      }}
    >
      Präsentieren
    </Button>
  );
};

// Custom Status Badge
const StatusBadge = (props: { label?: string }) => {
  const record = useRecordContext();
  if (!record) return null;

  const status = record._status;
  let label = 'Aktiv';
  let color: any = 'success';
  let icon = <CheckCircle size={14} />;

  if (status === 'closed') {
    label = 'Beendet';
    color = 'default';
    icon = <AlertCircle size={14} />;
  } else if (status === 'archived') {
    label = 'Archiviert';
    color = 'error';
    icon = <Archive size={14} />;
  }

  return (
    <Chip 
      icon={icon as any}
      label={label} 
      color={color} 
      variant="outlined" 
      size="small"
      sx={{ 
        borderRadius: '8px', 
        fontWeight: 'bold',
        fontSize: '0.75rem',
        borderWidth: '2px'
      }} 
    />
  );
};

// Custom Toolbar at the top of the list
const ListActions = () => (
  <TopToolbar sx={{ gap: 2, alignItems: 'center', mb: 2 }}>
    <CreateButton 
      id="create-poll-top-btn"
      label="Neue Abstimmung" 
      icon={<Plus size={18} />}
      sx={{ 
        borderRadius: '12px',
        px: 3,
        py: 1.5,
        backgroundColor: '#4f46e5',
        fontWeight: 'bold',
        textTransform: 'none',
        '&:hover': {
          backgroundColor: '#4338ca'
        }
      }}
    />
  </TopToolbar>
);

// Empty state when there are no polls created yet
const EmptyState = () => {
  const navigate = useNavigate();
  return (
    <Box 
      id="empty-state"
      sx={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        textAlign: 'center',
        py: 8,
        px: 4,
        background: '#ffffff',
        borderRadius: '20px',
        border: '2px dashed #e2e8f0'
      }}
    >
      <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-6">
        <Presentation size={32} />
      </div>
      <Typography variant="h5" sx={{ fontWeight: 'extrabold', mb: 1, color: '#0f172a' }}>
        Noch keine Abstimmungen erstellt
      </Typography>
      <Typography variant="body1" sx={{ color: '#64748b', maxW: '450px', mb: 4 }}>
        Erstelle deine erste Dot-Voting Kampagne, um Meinungen und Priorisierungen deines Teams spielerisch und interaktiv einzuholen.
      </Typography>
      <Button 
        id="create-poll-empty-btn"
        variant="contained" 
        color="primary"
        onClick={() => navigate('/dot-votes/create')}
        startIcon={<Plus size={18} />}
        sx={{
          borderRadius: '12px',
          px: 4,
          py: 1.8,
          fontSize: '1rem',
          fontWeight: 'bold',
          backgroundColor: '#4f46e5',
          textTransform: 'none',
          '&:hover': {
            backgroundColor: '#4338ca'
          }
        }}
      >
        Jetzt Abstimmung erstellen
      </Button>
    </Box>
  );
};

export default function PollList() {
  return (
    <Box sx={{ py: 4, px: 2 }}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <Typography variant="h4" sx={{ fontWeight: 850, color: '#0f172a', tracking: '-0.03em' }}>
            Deine Abstimmungen
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5 }}>
            Hier kannst du deine Abstimmungskampagnen verwalten und präsentieren.
          </Typography>
        </div>
      </Box>

      <List 
        resource="dot-votes"
        actions={<ListActions />}
        empty={<EmptyState />}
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
          {/* Format ID (Code) as Mono-spaced text */}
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
          <NumberField source="dotsPerVoter" label="Dots pro Voter" />
          <StatusBadge label="Status" />
          
          <PresentButton label="Präsentation" />
          <EditButton 
            id="edit-btn"
            label="Bearbeiten" 
            sx={{ color: '#475569', fontWeight: 'bold' }} 
          />
          <DeleteButton 
            id="delete-btn"
            label="Archivieren" 
            sx={{ color: '#ef4444', fontWeight: 'bold' }} 
          />
        </Datagrid>
      </List>
    </Box>
  );
}
