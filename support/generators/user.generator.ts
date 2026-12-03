import { faker } from '@faker-js/faker';
import type { UserRegisterDto } from '@models/user';

export function generateUser(): UserRegisterDto {
  const id = faker.string.uuid();

  return {
    username: `api-${id}`,
    email: `api-${id}@example.com`,
    password: faker.internet.password({ length: 16 }),
    firstName: generateName(() => faker.person.firstName()),
    lastName: generateName(() => faker.person.lastName()),
  };
}

// Faker can return names shorter than the API's minimum of four characters. At least five, so a
// generated user also signs up on the bug-mode stack (tests/planted/b16.spec.ts covers the boundary).
function generateName(createName: () => string): string {
  let name: string;
  do {
    name = createName();
  } while (name.length < 5 || name.length > 255);
  return name;
}
