import React, { useEffect, useState } from 'react';
import { useInput, ValidationError } from 'react-admin';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Button, Card, Box, Typography, FormHelperText } from '@mui/material';
import { GripVertical, Trash2, Plus } from 'lucide-react';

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
    if (options.length <= 2) return;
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

      <DragDropContext
        onDragEnd={onDragEnd}
        dragHandleUsageInstructions="Drücke die Leertaste, um die Option aufzunehmen. Verschiebe sie mit den Pfeiltasten und lege sie mit der Leertaste ab. Mit Escape brichst du ab."
      >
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
                      <div 
                        {...provided.dragHandleProps} 
                        id={`option-grip-${index}`}
                        className="mt-3 cursor-grab text-slate-400 hover:text-indigo-600 transition-colors"
                      >
                        <GripVertical size={20} />
                      </div>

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
          <ValidationError error={error.message as string} />
        </FormHelperText>
      )}
    </Box>
  );
};

export default OptionsInput;
