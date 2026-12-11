import { describeModuleConformance } from "@wellkin/core/testing";
import { biometricsServer } from "../server.ts";
import { biometricsWeb } from "../web.ts";

describeModuleConformance({ server: biometricsServer, web: biometricsWeb });
