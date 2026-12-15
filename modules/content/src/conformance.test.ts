import { describeModuleConformance } from "@wellkin/core/testing";
import { contentServer } from "../server.ts";
import { contentWeb } from "../web.ts";

describeModuleConformance({ server: contentServer, web: contentWeb });
