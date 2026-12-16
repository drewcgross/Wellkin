import { describeModuleConformance } from "@wellkin/core/testing";
import { accountServer } from "../server.ts";
import { accountWeb } from "../web.ts";

describeModuleConformance({ server: accountServer, web: accountWeb });
