export const assistantModels = [
  { id: 'gpt-5.4-mini', name: 'GPT-5.4 mini', description: 'For everyday coaching and interview follow-ups.' },
  { id: 'gpt-5.4', name: 'GPT-5.4', description: 'For deeper architecture reviews and trickier trade-offs.' },
] as const;

export const defaultAssistantModel = assistantModels[0].id;
