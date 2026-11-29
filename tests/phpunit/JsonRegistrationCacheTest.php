<?php
// phpcs:disable WordPress.WP.AlternativeFunctions

use MBB\Extensions\CustomModel\Register as CustomModelRegister;
use MBB\JsonService;

class JsonRegistrationCacheTest extends WP_UnitTestCase {
	private static string $json_dir = '';

	/**
	 * Filter callback for mb_json_paths.
	 *
	 * @var callable
	 */
	private $paths_filter;

	/**
	 * Filter callback for mbb_json_files.
	 *
	 * @var callable
	 */
	private $files_filter;

	public static function set_up_before_class(): void {
		parent::set_up_before_class();
		self::$json_dir = trailingslashit( sys_get_temp_dir() ) . 'mbb-json-cache-test-' . uniqid();
		wp_mkdir_p( self::$json_dir );
	}

	public static function tear_down_after_class(): void {
		if ( is_dir( self::$json_dir ) ) {
			rmdir( self::$json_dir );
		}
		parent::tear_down_after_class();
	}

	public function set_up(): void {
		parent::set_up();

		$dir                = self::$json_dir;
		$this->paths_filter = static fn(): array => [ $dir ];
		$this->files_filter = static fn(): array => glob( $dir . '/*.json' ) ?: [];
		add_filter( 'mb_json_paths', $this->paths_filter );
		add_filter( 'mbb_json_files', $this->files_filter );
		add_filter( 'mbb_local_json_enabled', '__return_true' );

		$this->clean_json_dir();
		JsonService::clear_cache();
		CustomModelRegister::clear_cache();
	}

	public function tear_down(): void {
		remove_filter( 'mb_json_paths', $this->paths_filter );
		remove_filter( 'mbb_json_files', $this->files_filter );
		remove_filter( 'mbb_local_json_enabled', '__return_true' );

		$this->clean_json_dir();
		JsonService::clear_cache();
		CustomModelRegister::clear_cache();

		parent::tear_down();
	}

	private function clean_json_dir(): void {
		foreach ( glob( self::$json_dir . '/*' ) ?: [] as $file ) {
			chmod( $file, 0644 );
			wp_delete_file( $file );
		}
	}

	public function test_registration_items_match_get_unparsed(): void {
		$this->write_json( 'book.json', [
			'$schema' => 'https://schemas.metabox.io/field-group.json',
			'id'      => 'book',
			'title'   => 'Book',
			'fields'  => [
				[
					'_id'  => 'isbn_1',
					'id'   => 'isbn',
					'type' => 'text',
					'name' => 'ISBN',
				],
			],
		] );
		$this->write_json( 'theme-options.json', [
			'$schema' => 'https://schemas.metabox.io/settings-page.json',
			'id'      => 'theme-options',
			'title'   => 'Theme Options',
		] );
		$this->write_json( 'book-author.json', [
			'$schema' => 'https://schemas.metabox.io/relationships.json',
			'id'      => 'book-author',
			'title'   => 'Book Author',
			'from'    => [
				'object_type' => 'post',
				'post_type'   => 'post',
			],
			'to'      => [
				'object_type' => 'post',
				'post_type'   => 'page',
			],
		] );
		$this->write_json( 'event.json', [
			'$schema' => 'https://schemas.metabox.io/custom-model.json',
			'name'    => 'event',
			'table'   => 'wp_events',
			'labels'  => [ 'name' => 'Events' ],
		] );

		foreach ( [ 'meta-box', 'mb-settings-page', 'mb-relationship', 'mb-model' ] as $post_type ) {
			$expected = array_map(
				static fn( array $item ): array => [
					'file' => $item['file'],
					'data' => $item['data'],
				],
				JsonService::get_unparsed( $post_type )
			);

			$actual = JsonService::get_registration_items( $post_type );
			$this->assertCount( 1, $actual );
			$this->assertSame( $expected, $actual );
		}
	}

	public function test_second_call_reads_from_cache_without_reading_file(): void {
		$file = $this->write_json( 'book.json', [
			'$schema' => 'https://schemas.metabox.io/field-group.json',
			'id'      => 'book',
			'title'   => 'Book Cached',
			'fields'  => [],
		] );

		$first = JsonService::get_registration_items( 'meta-box' );
		$this->assertCount( 1, $first );

		chmod( $file, 0000 );
		try {
			$this->new_request();
			$second = JsonService::get_registration_items( 'meta-box' );
			$this->assertSame( $first, $second );
		} finally {
			chmod( $file, 0644 );
		}
	}

	public function test_cache_invalidates_on_edit_add_and_delete(): void {
		$file = $this->write_json( 'book.json', [
			'$schema' => 'https://schemas.metabox.io/field-group.json',
			'id'      => 'book',
			'title'   => 'Book v1',
			'fields'  => [],
		] );

		$v1 = JsonService::get_registration_items( 'meta-box' );
		$this->assertSame( 'Book v1', $v1[0]['data']['meta_box']['title'] );

		$this->write_json( 'book.json', [
			'$schema' => 'https://schemas.metabox.io/field-group.json',
			'id'      => 'book',
			'title'   => 'Book v2',
			'fields'  => [],
		] );
		touch( $file, time() + 2 );

		$this->new_request();
		$v2 = JsonService::get_registration_items( 'meta-box' );
		$this->assertSame( 'Book v2', $v2[0]['data']['meta_box']['title'] );

		$movie_file = $this->write_json( 'movie.json', [
			'$schema' => 'https://schemas.metabox.io/field-group.json',
			'id'      => 'movie',
			'title'   => 'Movie',
			'fields'  => [],
		] );
		$this->new_request();
		$added = JsonService::get_registration_items( 'meta-box' );
		$this->assertCount( 2, $added );

		wp_delete_file( $movie_file );
		$this->new_request();
		$deleted = JsonService::get_registration_items( 'meta-box' );
		$this->assertCount( 1, $deleted );
		$this->assertSame( 'Book v2', $deleted[0]['data']['meta_box']['title'] );
	}

	public function test_custom_model_json_mode_skips_wp_query_when_signature_matches(): void {
		if ( ! function_exists( 'mb_register_model' ) ) {
			$this->markTestSkipped( 'Requires MB Custom Table.' );
		}

		global $wpdb;
		$table_v1 = $wpdb->prefix . 'events_bench';
		$table_v2 = $wpdb->prefix . 'events_bench_v2';

		try {
			$file = $this->write_json( 'event.json', [
				'$schema' => 'https://schemas.metabox.io/custom-model.json',
				'name'    => 'event',
				'table'   => $table_v1,
				'labels'  => [ 'name' => 'Events' ],
			] );

			$register = new CustomModelRegister();
			$register->register_models();

			$queries = 0;
			$counter = static function ( $posts, $query ) use ( &$queries ) {
				if ( 'mb-model' === $query->get( 'post_type' ) ) {
					++$queries;
				}
				return $posts;
			};
			add_filter( 'posts_pre_query', $counter, 10, 2 );
			$this->new_request();
			$register->register_models();
			remove_filter( 'posts_pre_query', $counter, 10 );

			$this->assertSame( 0, $queries );
			$models = get_option( CustomModelRegister::CACHE_OPTION );
			$this->assertArrayHasKey( 'event', $models );

			$this->write_json( 'event.json', [
				'$schema' => 'https://schemas.metabox.io/custom-model.json',
				'name'    => 'event',
				'table'   => $table_v2,
				'labels'  => [ 'name' => 'Events v2' ],
			] );
			touch( $file, time() + 2 );

			$this->new_request();
			$register->register_models();
			$updated = get_option( CustomModelRegister::CACHE_OPTION );
			$this->assertSame( $table_v2, $updated['event']['table'] );
		} finally {
			$wpdb->query( "DROP TABLE IF EXISTS `{$table_v1}`, `{$table_v2}`" ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery, WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		}
	}

	private function new_request(): void {
		foreach ( [ 'unparsed', 'signature', 'registration' ] as $property ) {
			$reflection = new ReflectionProperty( JsonService::class, $property );
			if ( PHP_VERSION_ID < 80100 ) {
				$reflection->setAccessible( true );
			}
			$reflection->setValue( null, null );
		}
	}

	private function write_json( string $filename, array $data ): string {
		$path = trailingslashit( self::$json_dir ) . $filename;
		file_put_contents( $path, wp_json_encode( $data ) );
		return $path;
	}
}
