import React from 'react';
import { Button } from '@mui/material';
import { Presentation } from 'lucide-react';
import { useRecordContext } from 'react-admin';
import { useNavigate } from 'react-router-dom';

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

export default PresentButton;
