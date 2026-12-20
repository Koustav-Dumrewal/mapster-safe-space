declare module "@svg-maps/india" {
  const indiaMap: {
    label: string;
    viewBox: string;
    locations: Array<{ id: string; name: string; path: string }>;
  };
  export default indiaMap;
}
