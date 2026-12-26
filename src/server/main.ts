import { startBank } from './bank';
import { startConfig } from './config';
import { startIdentity } from './identity';
import { startMail } from './mail';
import { startNotice } from './notice';
import { startVehicles } from './vehicles';
import { startWorld } from './world';

startNotice();
startIdentity();
startConfig();
startWorld();
startBank();
startVehicles();
startMail();
