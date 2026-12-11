# Goals is a wellness module, not part of the core framework

Goals cut across modules (biometric targets, workout consistency, diet limits), so the obvious home is the core framework. We made Goals an ordinary wellness module instead. It finds other modules' numeric data through core's registry API and reads it only through their capabilities, the same way agents will. That keeps the core small and puts the capability path to real use. Dependencies run one way: no module depends on Goals. So goal visuals (such as a target line) appear only in Goals' own UI, not inside other modules' pages.

## Considered Options

- **Core owns goals**: rejected. It adds a cross-cutting feature to core that a module can deliver through the existing boundary.
- **Each module owns its own goals**: rejected. There would be no shared goal concept, and goals couldn't line up across modules.
