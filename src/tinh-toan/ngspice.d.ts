declare module '*/ngspice/ngspice.js' {
  export class Simulation {
    start(): Promise<void>;
    setNetList(s: string): void;
    runSim(): Promise<{ data: { name: string; values: any }[] }>;
  }
}
