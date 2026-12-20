import { create } from "zustand";

const useResumeStore = create((set) => ({
  rawFile: null,

  sections: null,
  sectionDetection: null,
  skills: null,
  atsScore: null,
  matchResult: null,
  feedback: null,

  analysedAt: null,
  loading: false,
  error: null,

  setRawFile: (file) => set({ rawFile: file }),

  setLoading: (val) => set({ loading: val }),

  setError: (err) => set({ error: err, loading: false }),

  setResult: (data) =>
    set({
      sections: data.sections ?? null,
      sectionDetection: data.sectionDetection ?? null,
      skills: data.skills ?? null,
      atsScore: data.atsScore ?? null,
      matchResult: data.matchResult ?? null,
      feedback: data.feedback ?? null,
      analysedAt: new Date().toISOString(),
      loading: false,
    }),

  clearAnalysis: () =>
    set({
      rawFile: null,
      sections: null,
      sectionDetection: null,
      skills: null,
      atsScore: null,
      matchResult: null,
      feedback: null,
      analysedAt: null,
      loading: false,
      error: null,
    }),
}));

export default useResumeStore;