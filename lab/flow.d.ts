/** Source-only motion preview. Own the element's transform exclusively. */
export function createFlow(element:HTMLElement):Readonly<{
  reveal(): "started" | "skipped";
  cancel(): void;
  dispose(): void;
}>;
