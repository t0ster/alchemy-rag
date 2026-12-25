import * as DomainEffectUI from "@alchemy.run/domain/EffectUI";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";

export const Lad2UI = DomainEffectUI.make(Lad2Api);
