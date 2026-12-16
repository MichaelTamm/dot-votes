import React from 'react';
import { TopToolbar, ListButton } from 'react-admin';
import { ArrowLeft } from 'lucide-react';
import PresentAction from './PresentAction';

const EditActions = () => (
  <TopToolbar sx={{ gap: 1, alignItems: 'center', mb: 2 }}>
    <PresentAction />
    <ListButton 
      id="back-to-list-btn"
      label="Abbrechen" 
      icon={<ArrowLeft size={16} />}
      sx={{ borderRadius: '10px', fontWeight: 'bold' }} 
    />
  </TopToolbar>
);

export default EditActions;
