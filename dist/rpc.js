import { Rpc } from "@opencode/plugin/rpc";
import { z } from "zod";
import { Discovery, ModelRef, Override, Registry, ServerInput, } from "./types.js";
const serverID = z.object({ serverID: z.string().uuid() });
const errors = { operation: z.object({}) };
export const LocalLLM = Rpc.define({
    id: "localllm",
    methods: {
        list: { input: z.object({}), output: Registry, errors },
        probe: { input: ServerInput, output: Discovery, errors },
        add: {
            input: z.object({ server: ServerInput, enabled: z.array(z.string()) }),
            output: Registry,
            errors,
        },
        refresh: {
            input: z.object({ serverID: z.string().uuid().optional() }),
            output: Registry,
            errors,
        },
        edit: {
            input: serverID.extend({ server: ServerInput }),
            output: Registry,
            errors,
        },
        remove: { input: serverID, output: Registry, errors },
        clear: { input: z.object({}), output: Registry, errors },
        enable: {
            input: serverID.extend({ enabled: z.array(z.string()) }),
            output: Registry,
            errors,
        },
        preference: {
            input: ModelRef.extend({
                favorite: z.boolean().optional(),
                override: Override.optional(),
            }),
            output: Registry,
            errors,
        },
        resolve: {
            input: ModelRef,
            output: z.object({ providerID: z.string(), modelID: z.string() }),
            errors,
        },
    },
    events: {},
});
