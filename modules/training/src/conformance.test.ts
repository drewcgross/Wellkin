import { describeModuleConformance } from "@wellkin/core/testing";
import { trainingServer } from "../server.ts";
import { trainingWeb } from "../web.ts";

describeModuleConformance({ server: trainingServer, web: trainingWeb });
