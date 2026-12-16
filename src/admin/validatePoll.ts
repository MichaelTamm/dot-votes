export const validatePoll = (values: any) => {
  const errors: any = {};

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
