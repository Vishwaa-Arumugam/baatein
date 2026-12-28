import type { LanguageCode } from "@baatein/contracts";
import { randomBytes } from "node:crypto";
import { validationFailed } from "../../core/errors.js";
import type { FamilyBook, Parent, Story, User } from "../../domain/models.js";
import type { BookTranslator, DocumentReader, StoryDictator, UploadedFile, VoiceNote } from "../../ports/conversation.js";
import type { BlobStorage } from "../../ports/language.js";
import type { FamilyBooksRepository, StoriesRepository } from "../../ports/repositories.js";
import type { ParentsService } from "../parents/service.js";
import { familyBookHtml } from "./book-html.js";

/** The Family Book: the stories each parent has shared, and the book made from them. */
export class StoriesService {
  constructor(
    private readonly repo: StoriesRepository,
    private readonly books: FamilyBooksRepository,
    private readonly parents: ParentsService,
    private readonly storage: BlobStorage,
    private readonly dictator: StoryDictator,
    private readonly translator: BookTranslator,
    private readonly reader: DocumentReader,
  ) {}

  async list(user: User, parentId: string): Promise<Story[]> {
    const parent = await this.parents.get(user.id, parentId);
    return this.repo.listForParent(parent.id);
  }

  /** Called after a check-in when Sarvam Prism decides the story is worth keeping. */
  keepFromCheckIn(user: User, parent: Parent, callId: string, text: string): Promise<Story> {
    return this.repo.create({ parentId: parent.id, source: "check-in", callId, title: null, text, language: user.language });
  }

  /** A story the parent told Baatein's story agent in a Kahaani Call (Sarvam Voice Agents). */
  keepFromKahaani(user: User, parent: Parent, text: string): Promise<Story> {
    return this.repo.create({
      parentId: parent.id,
      source: "kahaani",
      callId: null,
      title: `${parent.name}, in a Kahaani Call`,
      text,
      language: user.language,
    });
  }

  find(id: string): Promise<Story | null> {
    return this.repo.findById(id);
  }

  /** "Tell a story": Sarvam Dictate turns a spoken memory into a written page. */
  async dictate(user: User, parentId: string, note: VoiceNote): Promise<Story> {
    const parent = await this.parents.get(user.id, parentId);
    const page = await this.dictator.write(note, {
      parentName: parent.name,
      relation: parent.relation,
      writeIn: user.language as LanguageCode,
    });
    return this.repo.create({
      parentId: parent.id,
      source: "dictated",
      callId: null,
      title: page.title,
      text: page.story,
      language: user.language,
    });
  }

  /**
   * "Add a photo": Sarvam Document AI reads a handwritten recipe, letter or diary page.
   * It's kept word for word, in the parent's language: it's their handwriting, not a summary.
   */
  async fromPhoto(user: User, parentId: string, photo: UploadedFile): Promise<Story> {
    const parent = await this.parents.get(user.id, parentId);
    const text = await this.reader.read(photo, parent.language as LanguageCode);
    if (text.trim() === "") throw validationFailed({ photo: "Couldn't find any writing in that photo" });

    return this.repo.create({
      parentId: parent.id,
      source: "photo",
      callId: null,
      title: `In ${parent.name}'s own words`,
      text,
      language: parent.language,
    });
  }

  async latestBook(user: User, parentId: string): Promise<FamilyBook | null> {
    const parent = await this.parents.get(user.id, parentId);
    return this.books.latestForParent(parent.id);
  }

  /**
   * Makes the Family Book: an HTML page in the user's language, then (if the parent reads
   * another language) Sarvam Document AI translates it in the background.
   */
  async makeBook(user: User, parentId: string): Promise<FamilyBook> {
    const parent = await this.parents.get(user.id, parentId);
    const stories = await this.repo.listForParent(parent.id);
    if (stories.length === 0) throw validationFailed({ stories: "Add a story first" });

    const html = familyBookHtml({
      parentName: parent.name,
      relation: parent.relation,
      userName: user.name,
      language: user.language,
      stories,
    });
    const originalKey = bookKey(parent.id, user.language);
    await this.storage.put(originalKey, new TextEncoder().encode(html), "text/html");

    const needsTranslation = parent.language !== user.language;
    let translatedLanguage: string | null = null;
    if (needsTranslation) translatedLanguage = parent.language;

    const book = await this.books.create({
      parentId: parent.id,
      status: needsTranslation ? "translating" : "ready",
      storyCount: stories.length,
      originalLanguage: user.language,
      originalKey,
      translatedLanguage,
    });

    if (needsTranslation) {
      // Document translation takes a minute or two; the app polls for the result.
      void this.translateInBackground(book, html, user.language as LanguageCode, parent.language as LanguageCode);
    }
    return book;
  }

  private async translateInBackground(book: FamilyBook, html: string, from: LanguageCode, to: LanguageCode) {
    try {
      const translated = await this.translator.translateHtml(html, from, to);
      const key = bookKey(book.parentId, to);
      await this.storage.put(key, new TextEncoder().encode(translated), "text/html");
      await this.books.markReady(book.id, key);
    } catch (e) {
      const message = (e as Error).message;
      console.warn(`Family Book translation failed: ${message}`);
      await this.books.markFailed(book.id, message);
    }
  }
}

/** A hard-to-guess file name, since books can be opened by link to share with family. */
function bookKey(parentId: string, language: string): string {
  return `books/${parentId}/${language}-${randomBytes(8).toString("hex")}.html`;
}
