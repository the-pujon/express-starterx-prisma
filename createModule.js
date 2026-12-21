const fs = require("fs");
const path = require("path");

const rawName = process.argv[2];
if (!rawName) {
  console.error(
    "❌ Please provide a module name. Example: npm run create-module Chat",
  );
  process.exit(1);
}

const moduleName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
const kebabName = rawName
  .replace(/([a-z])([A-Z])/g, "$1-$2")
  .toLowerCase();

const baseDir = path.join(__dirname, "src", "modules", moduleName);

if (fs.existsSync(baseDir)) {
  console.error(`⚠️ The module "${moduleName}" already exists!`);
  process.exit(1);
}

const directories = [
  "domain/entities",
  "domain/enums",
  "domain/events",
  "domain/exceptions",
  "domain/ports",
  "application/services",
  "application/dto",
  "infrastructure/persistence/mappers",
  "infrastructure/persistence/repositories",
  "infrastructure/adapters",
  "presentation/controllers",
  "presentation/routes",
  "presentation/validation",
];

for (const dir of directories) {
  fs.mkdirSync(path.join(baseDir, dir), { recursive: true });
}

const files = {
  "index.ts": `// Public API for the ${moduleName} module.
// Other modules should only import from this entry point.

export { ${moduleName}Routes } from "./presentation/routes/${kebabName}.route";
export { ${moduleName}Service } from "./application/services/${kebabName}.service";
export type { I${moduleName}Repository } from "./domain/ports/${kebabName}.repository.interface";
`,
  [`domain/entities/${kebabName}.model.ts`]: `export class ${moduleName} {
  constructor(public readonly id: string) {}
}
`,
  [`domain/ports/${kebabName}.repository.interface.ts`]: `import { ${moduleName} } from "../entities/${kebabName}.model";

export interface I${moduleName}Repository {
  findById(id: string): Promise<${moduleName} | null>;
}
`,
  [`domain/exceptions/${kebabName}.exceptions.ts`]: `import AppError from "../../../../core/http/errors/AppError";
import httpStatus from "http-status";

export class ${moduleName}NotFoundException extends AppError {
  constructor(message = "${moduleName} not found") {
    super(httpStatus.NOT_FOUND, message);
  }
}
`,
  [`application/services/${kebabName}.service.ts`]: `import { I${moduleName}Repository } from "../../domain/ports/${kebabName}.repository.interface";

export class ${moduleName}Service {
  constructor(private readonly ${kebabName.replace(/-/g, "")}Repository: I${moduleName}Repository) {}
}
`,
  [`infrastructure/persistence/repositories/prisma-${kebabName}.repository.ts`]: `import prisma from "../../../../../core/database/prisma";
import { I${moduleName}Repository } from "../../../domain/ports/${kebabName}.repository.interface";
import { ${moduleName} } from "../../../domain/entities/${kebabName}.model";

export class Prisma${moduleName}Repository implements I${moduleName}Repository {
  async findById(_id: string): Promise<${moduleName} | null> {
    void prisma;
    return null;
  }
}
`,
  [`presentation/controllers/${kebabName}.controller.ts`]: `import { ${moduleName}Service } from "../../application/services/${kebabName}.service";

export class ${moduleName}Controller {
  constructor(private readonly ${kebabName.replace(/-/g, "")}Service: ${moduleName}Service) {}
}
`,
  [`presentation/routes/${kebabName}.route.ts`]: `import express from "express";
import { ${moduleName}Controller } from "../controllers/${kebabName}.controller";
import { ${moduleName}Service } from "../../application/services/${kebabName}.service";
import { Prisma${moduleName}Repository } from "../../infrastructure/persistence/repositories/prisma-${kebabName}.repository";

const router = express.Router();

// Composition Root
const repository = new Prisma${moduleName}Repository();
const service = new ${moduleName}Service(repository);
const controller = new ${moduleName}Controller(service);
void controller;

export const ${moduleName}Routes = router;
`,
  [`presentation/validation/${kebabName}.validation.ts`]: `import { z } from "zod";

export const ${moduleName}Validation = {
  exampleSchema: z.object({}),
};
`,
};

for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.join(baseDir, relPath);
  fs.writeFileSync(fullPath, content, "utf-8");
}

console.log(
  `✅ Module "${moduleName}" created successfully at src/modules/${moduleName}`,
);
console.log(
  `👉 Register ${moduleName}Routes from "../../modules/${moduleName}" in src/core/http/routes.ts`,
);
