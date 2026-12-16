import React from 'react';
import { TopToolbar, CreateButton } from 'react-admin';
import { Plus } from 'lucide-react';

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
        color: '#ffffff',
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

export default ListActions;
