import React from 'react';
import { SimpleForm, TextInput, NumberInput } from 'react-admin';
import { Box, Divider } from '@mui/material';
import OptionsInput from './OptionsInput';
import { validatePoll } from './validatePoll';

interface PollFormProps {
  defaultDotsValue?: number;
  children?: React.ReactNode;
}

export const PollForm = ({ defaultDotsValue, children }: PollFormProps) => (
  <SimpleForm validate={validatePoll} sx={{ p: 4, background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
    <TextInput
      id="poll-title-input"
      source="title"
      label="Titel der Abstimmung"
      fullWidth
      required
      sx={{ mb: 3 }}
    />

    <Box sx={{ display: 'flex', gap: 3, mb: 3 }}>
      <NumberInput
        id="poll-dots-input"
        source="dotsPerVoter"
        label="Dots pro Teilnehmer"
        defaultValue={defaultDotsValue}
        min={1}
        required
        sx={{ maxWidth: '200px' }}
      />
      {children}
    </Box>

    <Divider sx={{ my: 4, width: '100%' }} />

    <OptionsInput source="options" />
  </SimpleForm>
);
