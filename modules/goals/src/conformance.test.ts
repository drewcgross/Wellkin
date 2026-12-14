import { describeModuleConformance } from "@wellkin/core/testing";
import { goalsServer } from "../server.ts";
import { goalsWeb } from "../web.ts";

describeModuleConformance({ server: goalsServer, web: goalsWeb });
