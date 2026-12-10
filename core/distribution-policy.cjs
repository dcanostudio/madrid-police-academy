'use strict';
function checkRelease(config,id,meta){
  const e=config.editions[id];
  if(!e||e.status!=="active-development")throw Error("Unknown or inactive edition");
  if(config.distribution.mode!=="single-edition-artifact"||config.distribution.corePublic||config.distribution.editionSelector||config.distribution.shipRepository)throw Error("Invalid distribution policy");
  if(!meta||meta.edition!==id||meta.name!==e.name||meta.deploymentPath!==e.deploymentPath||meta.storageKey!==e.storageKey||meta.cachePrefix!==e.cachePrefix||meta.audioCache!==e.audioCache)throw Error("Edition identity mismatch");
  if(!Array.isArray(meta.editions)||meta.editions.length!==1||meta.editions[0]!==id||meta.includesMasterBank!==false||meta.includesPendingContent!==false||meta.includesEditionSelector!==false)throw Error("Mixed or unreviewed content");
  if(!config.distribution.publicationEnabled||!e.releaseAllowed)throw Error("Publication disabled");
  return true;
}
module.exports={checkRelease};
