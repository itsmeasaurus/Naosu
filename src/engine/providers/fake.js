export function createFakeProvider({ result, error } = {}) {
  const calls = [];
  return {
    calls,
    async check(text) {
      calls.push(text);
      if (error) throw error;
      return result;
    },
  };
}
