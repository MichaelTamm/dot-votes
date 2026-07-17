import React, { useEffect, useState } from 'react';
import { 
  Create, 
  Edit, 
  SimpleForm, 
  TextInput, 
  NumberInput, 
  SelectInput, 
  useInput, 
  useRecordContext,
  TopToolbar,
  ListButton
} from 'react-admin';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Button, Card, Box, Typography, FormHelperText, Divider } from '@mui/material';
import { GripVertical, Trash2, Plus, Presentation, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// ----------------------------------------------------------------------------
// OPTIONS DRAG & DROP INPUT COMPONENT
// ----------------------------------------------------------------------------
interface OptionData {
  title: string;
  description: string;
}

const OptionsInput = (props: any) => {
  const { field, fieldState: { error } } = useInput(props);
  const [options, setOptions] = useState<OptionData[]>(() => {
    if (field.value && field.value.length >= 2) return field.value;
    return [
      { title: '', description: '' },
      { title: '', description: '' }
    ];
  });

  // Sync internal state with react-admin form state
  useEffect(() => {
    field.onChange(options);
  }, [options]);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(options);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setOptions(items);
  };

  const handleAddOption = () => {
    setOptions([...options, { title: '', description: '' }]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return; // Prevent removing below minimum
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleFieldChange = (index: number, fieldName: keyof OptionData, val: string) => {
    const updated = options.map((opt, i) => {
      if (i === index) {
        return { ...opt, [fieldName]: val };
      }
      return opt;
    });
    setOptions(updated);
  };

  return (
    <Box id="options-manager-container" sx={{ my: 3, width: '100%' }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1, color: '#475569' }}>
        Optionen für die Abstimmung <span style={{ color: '#ef4444' }}>*</span>
      </Typography>
      <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>
        Füge mindestens zwei Optionen hinzu. Ziehe sie an dem Griffsymbol, um die Reihenfolge anzupassen.
      </Typography>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="options-list">
          {(provided) => (
            <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
              {options.map((opt, index) => (
                <Draggable key={index} draggableId={`opt-${index}`} index={index}>
                  {(provided, snapshot) => (
                    <Card
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      id={`option-card-${index}`}
                      sx={{
                        p: 2,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 2,
                        border: snapshot.isDragging ? '2px solid #4f46e5' : '1px solid #e2e8f0',
                        boxShadow: snapshot.isDragging ? '0 10px 15px -3px rgba(79, 70, 229, 0.1)' : 'none',
                        background: '#ffffff',
                        transition: 'border-color 0.2s',
                        borderRadius: '12px'
                      }}
                    >
                      {/* Drag Handle */}
                      <div 
                        {...provided.dragHandleProps} 
                        id={`option-grip-${index}`}
                        className="mt-3 cursor-grab text-slate-400 hover:text-indigo-600 transition-colors"
                      >
                        <GripVertical size={20} />
                      </div>

                      {/* Title & Description Inputs */}
                      <div className="flex-1 space-y-2">
                        <input
                          id={`option-title-${index}`}
                          type="text"
                          placeholder="Titel der Option (erforderlich)"
                          value={opt.title}
                          onChange={(e) => handleFieldChange(index, 'title', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold focus:border-indigo-600 focus:outline-none transition-colors"
                        />
                        <textarea
                          id={`option-desc-${index}`}
                          placeholder="Beschreibungstext (optional)"
                          rows={2}
                          value={opt.description}
                          onChange={(e) => handleFieldChange(index, 'description', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-600 focus:border-indigo-600 focus:outline-none transition-colors resize-none"
                        />
                      </div>

                      {/* Delete Action */}
                      {options.length > 2 && (
                        <button
                          id={`option-delete-${index}`}
                          type="button"
                          onClick={() => handleRemoveOption(index)}
                          className="mt-3 text-slate-400 hover:text-red-500 transition-colors p-1 cursor-pointer"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </Card>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <Button
        id="add-option-btn"
        variant="outlined"
        color="primary"
        onClick={handleAddOption}
        startIcon={<Plus size={16} />}
        sx={{
          mt: 3,
          borderRadius: '10px',
          fontWeight: 'bold',
          borderWidth: '2px',
          '&:hover': { borderWidth: '2px' }
        }}
      >
        Option hinzufügen
      </Button>

      {error && (
        <FormHelperText error sx={{ mt: 1, fontWeight: 'bold' }}>
          {error.message}
        </FormHelperText>
      )}
    </Box>
  );
};

// ----------------------------------------------------------------------------
// FORM VALIDATION
// ----------------------------------------------------------------------------
const validatePoll = (values: any) => {
  const errors: any = {};
  if (!values.title) {
    errors.title = 'Ein Titel ist erforderlich.';
  }
  
  if (!values.dotsPerVoter) {
    errors.dotsPerVoter = 'Bitte gib an, wie viele Dots jeder Teilnehmer bekommt.';
  } else if (values.dotsPerVoter < 1) {
    errors.dotsPerVoter = 'Mindestens 1 Dot pro Teilnehmer.';
  }

  // Validate drag and drop options
  if (!values.options || values.options.length < 2) {
    errors.options = 'Bitte füge mindestens zwei Optionen hinzu.';
  } else {
    const hasEmptyTitle = values.options.some((opt: any) => !opt.title || !opt.title.trim());
    if (hasEmptyTitle) {
      errors.options = 'Jede Option benötigt mindestens einen Titel.';
    }
  }

  return errors;
};

// ----------------------------------------------------------------------------
// PRESENT ACTION BUTTON (for Edit View)
// ----------------------------------------------------------------------------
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

// Custom Action Toolbar for Edit View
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

// ----------------------------------------------------------------------------
// CREATE VIEW
// ----------------------------------------------------------------------------
export const PollCreate = () => {
  return (
    <Box sx={{ py: 4, px: 2, maxW: '800px', mx: 'auto' }}>
      <Typography variant="h4" sx={{ fontWeight: 850, mb: 0.5, color: '#0f172a' }}>
        Neue Abstimmung erstellen
      </Typography>
      <Typography variant="body2" sx={{ color: '#64748b', mb: 4 }}>
        Trage den Titel und die Optionen ein. Eine eindeutige PIN wird automatisch beim Erstellen vergeben.
      </Typography>

      <Create resource="dot-votes" redirect="list">
        <SimpleForm validate={validatePoll} sx={{ p: 4, background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
          <TextInput 
            id="poll-title-input"
            source="title" 
            label="Titel der Abstimmung" 
            fullWidth 
            required
            sx={{ mb: 3 }}
          />

          <NumberInput 
            id="poll-dots-input"
            source="dotsPerVoter" 
            label="Dots pro Teilnehmer" 
            defaultValue={5} 
            min={1}
            required
            sx={{ mb: 3, maxWidth: '200px' }}
          />

          <Divider sx={{ my: 4, width: '100%' }} />

          <OptionsInput source="options" />
        </SimpleForm>
      </Create>
    </Box>
  );
};

// ----------------------------------------------------------------------------
// EDIT VIEW
// ----------------------------------------------------------------------------
export const PollEdit = () => {
  return (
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

      <Edit resource="dot-votes" actions={<EditActions />} mutationMode="pessimistic">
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
              min={1}
              required
              sx={{ maxWidth: '180px' }}
            />

            <SelectInput
              id="poll-status-select"
              source="_status"
              label="Status"
              choices={[
                { id: 'active', name: 'Aktiv' },
                { id: 'closed', name: 'Beendet (Abgeschlossen)' },
                { id: 'archived', name: 'Archiviert' }
              ]}
              sx={{ minWidth: '220px' }}
            />
          </Box>

          <Divider sx={{ my: 4, width: '100%' }} />

          <OptionsInput source="options" />
        </SimpleForm>
      </Edit>
    </Box>
  );
};
