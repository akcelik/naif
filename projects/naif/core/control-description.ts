import { Directive } from '@angular/core';

/**
 * A description with markup in it (UIStruct `[strctControlDescription]`,
 * K-61), projected into `naif-checkbox`, `naif-toggle` or `naif-radio` where
 * the string `description` is drawn, and linked to the control the same way:
 * said after its name, never part of it.
 *
 *   <naif-checkbox [(checked)]="firewall">
 *     Open the ports
 *     <span naifControlDescription>Adds rules to <strong>Windows Firewall</strong> on each host.</span>
 *   </naif-checkbox>
 */
@Directive({ selector: '[naifControlDescription]' })
export class NaifControlDescription {}
