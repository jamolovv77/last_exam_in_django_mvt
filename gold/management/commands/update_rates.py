from django.core.management.base import BaseCommand, CommandError

from gold import rates


class Command(BaseCommand):
    help = "Update the gold prices now."

    def handle(self, *args, **options):
        if not rates.refresh(force=True):
            raise CommandError("Not updated: automatic mode is off or no source answered.")
        self.stdout.write("Gold prices updated.")
