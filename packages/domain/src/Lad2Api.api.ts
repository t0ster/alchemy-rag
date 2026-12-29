import * as Domain from "@alchemy.run/domain";
import { Lad2 } from "./Lad2.model.ts";

export class Lad2Api extends Domain.Api("Lad2Api", {
  model: Lad2,
  commands: ["IncrementCounter", "DecrementCounter", "StartChat", "RenameChat", "DeleteChat"],
  views: ["CounterTotal", "Chats"],
}) {}
