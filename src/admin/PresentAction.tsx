import React from 'react';
import { Button } from '@mui/material';
import { Presentation } from 'lucide-react';
import { useRecordContext } from 'react-admin';
import { useNavigate } from 'react-router-dom';

const PresentAction = () => {
  const record = useRecordContext();
  const navigate = useNavigate();
  if (!record) return null;

  return (
    <Button
      id="edit-form-present-btn"
      variant="contained"
      color="primary"
      startIcon={<Presentation size={18} />}
      onClick={() => navigate(`/present/${record.id}`)}
      sx={{ 
        borderRadius: '10px', 
        fontWeight: 'bold',
        mr: 2
      }}
    >
      Präsentieren
    </Button>
  );
};

export default PresentAction;
