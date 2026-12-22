export type Cue = {
  startMs: number;
  endMs: number;
  text: string;
  keywords: string[];
};
export type Metric = {
  value: number;
  label: string;
  unit?: string;
  digits?: number;
};
