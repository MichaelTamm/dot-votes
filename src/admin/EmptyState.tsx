import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { Presentation, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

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
        Erstelle deine erste Abstimmung, um Meinungen und Priorisierungen deines Teams spielerisch und interaktiv einzuholen.
      </Typography>
      <Button 
        id="create-poll-empty-btn"
        variant="contained" 
        color="primary"
        onClick={() => navigate('/aktuelle-abstimmungen/create')}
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

export default EmptyState;
