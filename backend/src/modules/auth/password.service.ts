import { Injectable } from "@nestjs/common";
import { pbkdf2, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";

const pbkdf2Async = promisify(pbkdf2);
const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = "sha512";

@Injectable()
export class PasswordService {
  async hash(password: string) {
    const salt = randomBytes(16).toString("hex");
    const derivedKey = await pbkdf2Async(password, salt, ITERATIONS, KEY_LENGTH, DIGEST);
    return `${ITERATIONS}:${salt}:${derivedKey.toString("hex")}`;
  }

  async verify(password: string, storedHash: string) {
    const [iterationsValue, salt, hash] = storedHash.split(":");
    const iterations = Number(iterationsValue);
    if (!iterations || !salt || !hash) return false;

    const derivedKey = await pbkdf2Async(password, salt, iterations, KEY_LENGTH, DIGEST);
    const candidate = Buffer.from(derivedKey.toString("hex"), "hex");
    const expected = Buffer.from(hash, "hex");
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  }
}
